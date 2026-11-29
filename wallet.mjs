export const WALLET_VERSION=1;

export function creditCoins(a,amount){
 const thrift=a.isPlayer?0:Math.max(1,Math.min(10,Math.floor(a.traits?.thrift||1)));
 const reserve=Math.floor(amount*thrift/100);
 a.coins+=amount-reserve;
 if(reserve)a.auctionBank=(a.auctionBank||0)+reserve;
}

export function restoreAuctionReserve(a,version){
 const reserve=Math.max(0,Math.floor(a.auctionBank||0));
 a.auctionBank=version>=WALLET_VERSION?reserve:0;
 a.coins+=reserve-a.auctionBank;
}

export const shoppingFunds=a=>Math.max(0,a.coins||0)+(a.isPlayer?0:Math.max(0,a.auctionBank||0));
export function payForShopping(a,price){
 if(!Number.isFinite(price)||price<0||shoppingFunds(a)<price)return false;
 const cash=Math.min(a.coins,price);a.coins-=cash;if(price>cash)a.auctionBank-=price-cash;return true;
}
export const auctionFunds=a=>shoppingFunds(a);
