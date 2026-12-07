export function resolveProfileId(env, name) {
  return env.resolveProfileId ? env.resolveProfileId(name) : env.PLAYER_PROFILES.idFromName(name);
}
