import{t as localize,canonicalText,isCatalogText,legacyLabel}from'./language/index.mjs';
export const DEFAULT_GENDER={warrior:'male',greatsword:'female',archer:'female',crossbow:'male',mage:'male',priestess:'female',bard:'female',necromage:'male'};
export const HERO_VARIANTS={warrior:'warrior_female',greatsword:'greatsword_male',archer:'archer_male',crossbow:'crossbow_female',mage:'mage_female',priestess:'priestess_male',bard:'bard_male',necromage:'necromage_female'};
export const LEGACY_REST_CLASSES=['warrior','greatsword','archer','crossbow','mage','priestess'];
export const NEW_HERO_ASSETS=['bard','bard_male','necromage','necromage_female'];
export const genderFor=a=>['male','female'].includes(a.gender)?a.gender:DEFAULT_GENDER[a.type];
export const heroAsset=a=>genderFor(a)===DEFAULT_GENDER[a.type]?a.type:HERO_VARIANTS[a.type];
const classNames={
 warrior:{male:'hero-appearance.shield-warrior',female:'hero-appearance.shield-warrior-2'},
 greatsword:{male:'hero-appearance.greatsword-fighter',female:'hero-appearance.greatsword-fighter-2'},
 archer:{male:'hero-appearance.archer',female:'hero-appearance.archer-2'},
 crossbow:{male:'hero-appearance.crossbowman',female:'hero-appearance.crossbowwoman'},
 mage:{male:'hero-appearance.mage',female:'hero-appearance.mage-2'},
 priestess:{male:'hero-appearance.cleric',female:'hero-appearance.cleric'},
 bard:{male:'hero-appearance.bard',female:'hero-appearance.bard-2'},
 necromage:{male:'hero-appearance.necromage',female:'hero-appearance.necromage-2'},
};
const classKey=a=>classNames[a.type]?.[genderFor(a)];
export const heroName=a=>classKey(a)?localize(classKey(a)):a.type;
export const canonicalHeroName=a=>classKey(a)?canonicalText(classKey(a)):a.type;
export const archivedClassName=actor=>Object.hasOwn(classNames,actor.classId)?
 heroName({type:actor.classId,gender:actor.gender}):legacyLabel(actor.className);

export function actorDisplayName(actor){
 return actor?.id==='player'&&!actor.customName&&isCatalogText(actor.name,'engine.wanderer')?
  localize('engine.wanderer'):actor?.name;
}
