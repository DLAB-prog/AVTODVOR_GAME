param(
    [Parameter(Mandatory=$true)][string]$NewUrl,
    [Parameter(Mandatory=$true)][string]$ExpectedOldUrl
)
$ErrorActionPreference = 'Stop'
foreach ($url in @($NewUrl, $ExpectedOldUrl)) {
    $parsed = [Uri]$url
    if (!$parsed.IsAbsoluteUri -or $parsed.Scheme -ne 'https' -or
        $parsed.AbsolutePath -ne '/' -or $parsed.Query -or $parsed.Fragment -or $parsed.UserInfo) {
        throw 'Use an HTTPS origin without a path.'
    }
}
function ReadHidden([string]$label) {
    $value = Read-Host $label -AsSecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($value)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}
$token = ReadHidden 'TELEGRAM_BOT_TOKEN'
$secret = ReadHidden 'TELEGRAM_WEBHOOK_SECRET on the new server'
if ($token -notmatch '^\d+:[A-Za-z0-9_-]+$' -or $secret -notmatch '^[A-Za-z0-9_-]{32,256}$') {
    throw 'Check the bot token and webhook secret format.'
}
function InvokeBot([string]$method, [hashtable]$body) {
    $params = @{Method='Post';Uri=("https://api.telegram.org/bot$token/$method");ContentType='application/json';Body=($body | ConvertTo-Json -Compress -Depth 6);TimeoutSec=20}
    $result = Invoke-RestMethod @params
    if (!$result.ok) { throw 'Telegram refused the request.' }
    $result.result
}
$new = $NewUrl.TrimEnd('/')
$old = $ExpectedOldUrl.TrimEnd('/')
$endpoint = "$new/api/telegram/payments"
try {
    $before = InvokeBot 'getWebhookInfo' @{}
    if ($before.url -ne "$old/api/telegram/payments" -and $before.url -ne $endpoint) {
        Write-Host "Telegram currently uses: $($before.url)"
        throw 'The current webhook does not match the expected old or new URL.'
    }
    $null = InvokeBot 'setWebhook' @{url=$endpoint; secret_token=$secret;
        allowed_updates=@('pre_checkout_query','message'); drop_pending_updates=$false}
    $after = InvokeBot 'getWebhookInfo' @{}
    if ($after.url -ne $endpoint) { throw 'The webhook address could not be verified.' }
    Write-Host "Webhook now points to $endpoint"
    $null = InvokeBot 'setChatMenuButton' @{menu_button=@{type='web_app';text='Автодвор';web_app=@{url=$new}}}
    Write-Host "The default menu button now opens $new"
} catch {
    Write-Host 'The webhook and the menu button are separate Telegram settings. If the webhook was printed as updated, re-run the same command to retry the menu button.'
    exit 1
} finally {
    Remove-Variable token,secret -ErrorAction SilentlyContinue
}
