export const MAX_FARM_DEBT=60;
export const cappedFarmDebt=value=>Math.max(0,Math.min(MAX_FARM_DEBT,Number(value)||0));
export function normalizeFarmDebt(actor,city=false){
 return actor.farmDebt=!actor.alive||city?0:cappedFarmDebt(actor.farmDebt);
}
