// Monster combat modifiers never change the level-based reward formula.
export const mobHealth = (spec, level, bonusFactor = 0, mob) => mob?.dungeonStats
 ?mob.dungeonStats.hp*(level+1)/(mob.level+1):(25 + level * 25) * ((spec.hpFactor || 1) + bonusFactor);
export const mobArmor = (spec, level, mob) => mob?.dungeonStats
 ?mob.dungeonStats.defense*level/mob.level:level * 2 * (spec.defenseFactor || 1);
export const mobAttack = (spec, level, mob) => mob?.dungeonStats
 ?mob.dungeonStats.attack*(3+level*2.2)/(3+mob.level*2.2):(3 + (spec.attackLevel || level) * 2.2) * (spec.attackFactor || 1);
export const worldBossHpPerLevel = (spec, worldSettings) => spec.hpPerWorldLevel * (worldSettings.alliances && !spec.fixedWorldHp ? 2 : 1);
