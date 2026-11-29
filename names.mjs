const fallback={first:['Aldren','Balen','Cedric','Daren','Elwin','Faelan','Galen','Hador'],last:['Oakwood','Ironhill','Sunvale','Greywind','Ashford','Redleaf','Stonewood','Dawnfall']};
export function namePools(data={}){
  const combine=(a=[],b=[])=>[...new Set(a.flatMap(x=>b.map(y=>x+y)).filter(s=>/^[\p{L}-]+$/u.test(s)&&Array.from(s).length<=10))];
  return Object.fromEntries(['human','elf'].map(kind=>{
    const d=data[kind]||data.human||{},first=combine(d.first_start,d.first_end),last=combine(d.surname_prefix,d.surname_suffix);
    return[kind,{first:first.length?first:fallback.first,last:last.length?last:fallback.last}];
  }));
}
const beginnings=('Ad Ael Al An Ar Ash Av Bel Ber Bla Bran Bren Bri Cad Cal Car Cas Cel Cor Da Dal Dan Dar Del Dev Dor Dre Ed El Em En Er Ev Fal Fen Finn Gal Gar Gav Gil Glen Had Hal Har Hel Il Is Jan Jar Jor Ka Kel Ken La Lar Le Len Lor Luc Lys Mae Mal Mar Mel Mer Mor Na Nal Nel Nor Ol Or Os Pel Quin Ra Ren Rho Ro Ron Ros Sel Ser Sil Sol Sor Tal Tav Ter Thal Thel Tor Tra Tre Va Val Var Ver Wes Wil Wyn').split(' ');
const middles='ad al an ar av el en er ia il in ir iv ol on or ra re ri ro un va ve vi'.split(' ');
const endings={
 male:'an and ar ard as ash den dor ed el en er es eth ian il in ion ir is len lin lor mar mon ner neth nic or os ran ren ric rin ron ros son tan ter than thon tor vyn wyn'.split(' '),
 female:'a ada ale ana ara aria aya belle da ella ena essa ethia eva faye ia iana ida ila ina ira isa ise lena lia lina lora luna lysa mara maya mela mira na nelia nora ora rena ria rosa sera ta thea una vala vera via wynna yla'.split(' '),
};
const blockedNames=new Set(['malaria','cancer','salmon']);
const vowel=letter=>'aeiouy'.includes(letter);
const clusters=new Set('bl br ch cl cr dr dw fl fr gh gl gr ld lf lk lm ln lp lr ls lt lv mb mn mp nd ng nk ns nt ph pl pr rd rf rg rk rl rm rn rs rt rv sh sk sl sm sn sp st sw th tr tw wh wr'.split(' '));
function blend(parts){
 let name=parts[0];
 for(const part of parts.slice(1)){
  const end=name.toLowerCase(),overlap=end.endsWith(part.slice(0,2))?2:end.endsWith(part[0])?1:0;
  if(!overlap&&!vowel(end.at(-1))&&!vowel(part[0])&&!clusters.has(end.at(-1)+part[0]))return null;
  name+=part.slice(overlap);
 }
 return name.length>=3&&name.length<=10&&!blockedNames.has(name.toLowerCase())?name:null;
}
export function generateBotName(gender,rng,used){
 const tails=endings[gender]||endings.male;
 const pairs=beginnings.length*tails.length;
 const size=pairs*(middles.length+1);
 const candidate=index=>{
  const tail=tails[index%tails.length],start=beginnings[Math.floor(index/tails.length)%beginnings.length];
  const middle=middles[Math.floor(index/pairs)-1];
  return blend(middle?[start,middle,tail]:[start,tail]);
 };
 for(let attempt=0;attempt<12;attempt++){
  const roll=rng(),index=roll<.68?Math.floor(roll/.68*pairs):pairs+Math.floor((roll-.68)/.32*(size-pairs));
  const name=candidate(index);
  if(name&&!used.has(actorNameKey(name)))return name;
 }
 // Stable search covers a crowded name pool and deterministic test generators.
 for(let index=0;index<size;index++){
  const name=candidate(index);
  if(name&&!used.has(actorNameKey(name)))return name;
 }
 for(let index=0;;index++){
  const name=blend([beginnings[index%beginnings.length],middles[Math.floor(index/beginnings.length)%middles.length],index.toString(36).replace(/[0-9]/g,d=>String.fromCharCode(107+Number(d))),gender==='female'?'a':'en']);
  if(name&&!used.has(actorNameKey(name)))return name;
 }
}
export const actorNameKey=name=>typeof name==='string'?name.trim().split(/\s+/)[0].toLowerCase():'';
export const validActorName=name=>typeof name==='string'&&/^\p{L}+(?:-\p{L}+)*$/u.test(name)&&Array.from(name).length<=10;

export const CLAN_PREFIXES=["Amber","Ancient","Ashen","Azure","Crimson","Crystal","Dawn","Emerald","Frost","Golden","Ivory","Lunar","Misty","Obsidian","Quiet","Scarlet","Silver","Storm","Verdant","Wild","Autumn","Celestial","Copper","Desert","Diamond","Distant","Echoing","Elder","Fallen","Feral","Hidden","Hollow","Jade","Midnight","Northern","Opal","Radiant","Royal","Sacred","Sapphire","Silent","Solar","Southern","Twilight","Velvet","Violet","Wandering","Winter","Zephyr","Zenith"];
export const CLAN_SUFFIXES=["Alliance","Covenant","Guardians","Wanderers","Watch","Circle","Wolves","Ravens","Falcons","Dragons","Stars","Flame","Haven","Grove","Horizon","Keepers","Sentinels","Pilgrims","Seekers","Vanguard","Bastion","Beacons","Citadel","Comets","Companions","Conclave","Crown","Dancers","Dreamers","Eagles","Embers","Envoys","Exiles","Fellowship","Gryphons","Harbingers","Heralds","Hunters","Lanterns","Legion","Oracles","Outriders","Phoenix","Pioneers","Reapers","Riders","Sanctuary","Voyagers","Wardens","Wisps"];
export const DEFAULT_CLAN_NAMES=CLAN_PREFIXES.flatMap(first=>CLAN_SUFFIXES.map(last=>first+' '+last));
export const CLAN_SINGLE_NAMES=[
 ...CLAN_SUFFIXES,
 'Aegis','Alabaster','Alchemists','Anvil','Arcanum','Archers','Armada','Ascendants','Ashfall','Ashgrove',
 'Aster','Avalanche','Avengers','Awakened','Badgers','Banners','Barricade','Basilisks','Beaconfall','Belladonna',
 'Berserkers','Blackthorn','Bladesong','Blizzard','Bloom','Bloodmoon','Boarhounds','Boltstorm','Bonfire','Boulders',
 'Breakwater','Briarheart','Brightsteel','Brimstone','Brutes','Bulwark','Cadence','Cairns','Canopy','Caravan',
 'Carvers','Cavalry','Chalice','Chimera','Cinders','Cliffwatch','Cobras','Colossi','Corsairs','Crusaders',
 'Daggerfall','Dawnbreak','Daystar','Decoy','Defiance','Direwood','Dragoons','Dreadnoughts','Drifters','Duskveil',
 'Eclipse','Eden','Edgewalkers','Eldritch','Emberfall','Emissaries','Enclave','Endurance','Ents','Evergreen',
 'Fable','Farsight','Fateweavers','Fernwood','Firebrands','Fireflies','Flintlock','Foxtails','Freehold','Frostbite',
 'Gale','Gallants','Gargoyles','Garnet','Glaciers','Glade','Gladiators','Golems','Granite','Gravemark',
 'Grimward','Gust','Halberds','Harriers','Hawks','Heartwood','Hellhounds','Highborn','Hinterland','Hollowroot',
 'Honeycomb','Howlers','Hydras','Icicle','Ignition','Illusionists','Inferno','Ironbark','Ivythorn','Jackals',
 'Javelins','Juggernauts','Juniper','Keystone','Kingsguard','Kites','Knights','Labyrinth','Lancers','Larks',
 'Laurels','Lava','Leviathan','Lightning','Lionheart','Locusts','Longbow','Luminaries','Mammoths','Manticores',
 'Mariners','Marlins','Maelstrom','Meadow','Meridian','Mirage','Mistborn','Monolith','Moonrise','Moths',
 'Myrmidons','Nightfall','Nightshades','Nimbus','Nomads','Northwind','Oakheart','Oathbound','Obelisks','Onyx',
 'Osprey','Owls','Paladins','Panthers','Pathfinders','Pearl','Peregrines','Phantoms','Pikes','Praetorians',
 'Quicksilver','Quills','Radiance','Rampart','Rangers','Redoubt','Reef','Relics','Riftwalkers','Riverstone',
 'Rooks','Runeweavers','Sabres','Sages','Sandstorm','Scales','Scorpions','Seafarers','Seraphs','Shadeleaf',
 'Shoreline','Skyforge','Snowdrift','Sorcerers','Sparks','Stags','Starfall','Stonemark','Strix','Sunburst',
 'Talisman','Tempest','Thistles','Thunder','Tidewatch','Timber','Titans','Topaz','Torchbearers','Tundra',
 'Undertow','Unicorns','Valkyries','Vermilion','Vigil','Vipers','Voidwalkers','Volcano','Vortex','Warhounds',
 'Waterfall','Wayfarers','Whirlwind','Whitewood','Wildfire','Windriders','Wraiths','Wyverns','Yew','Zircon'
];
export const LEGACY_CLAN_NAMES=new Set('Iron Stone Wood Raven Silver Green Black Red White Gold Ashen Frost Storm Flint Steel Crow Wolf Oak Thorn Hawk Bear Fox Deer Swan Falcon Bright Dusk Shade Grim Swift Rain Snow Wind Bronze Ember River Clear Leaf Burn Mist Wild Glen Pine Briar Drake Vale Hearth Lark Sun Shadow Cinder'.split(' ').flatMap(first=>['Hand','Blade'].map(last=>first+' '+last)));
const clanWords=name=>String(name).toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(w=>!['of','the','and'].includes(w))||[];
export function similarClanName(a,b){const words=new Set(clanWords(a));return clanWords(b).some(w=>words.has(w));}
export function randomClanName(rng,used=new Set(),pool=DEFAULT_CLAN_NAMES){
 const choices=rng()<.1?pool:CLAN_SINGLE_NAMES;
 const words=new Set([...used].flatMap(clanWords));
 const available=choices.filter(name=>!clanWords(name).some(word=>words.has(word)));
 return available.length?available[Math.min(available.length-1,Math.floor(rng()*available.length))]:null;
}
export function shortenGeneratedClanNames(sim){const used=new Set(sim.clans.map(c=>c.name.toLowerCase()));for(const c of sim.clans){if(c.generated===false||!c.name.includes(' ')||sim.rng()<.1)continue;const short=c.name.trim().split(/\s+/).at(-1);used.delete(c.name.toLowerCase());if(![...used].some(n=>similarClanName(short,n)))c.name=short;else c.name=randomClanName(()=>.5,used,sim.clanNames)||c.name;used.add(c.name.toLowerCase());}}
