/* Classes, talents, gear and level curve. Numbers here are the whole balance of the game.
   Stat keys: hearts pow crit(%) bp shields dodge(%) last breakHeal xp(%) gold(%) hint(free hints per battle)
   hintXp guardFull breakShield brokenMul brkTurns heal banish fire skip eye smite weak streak(%) bpMax first */
const LEVELS=[0,150,400,750,1200,1800,2500,3300,4300,5500];
const levelOf=xp=>{let l=1;LEVELS.forEach((n,i)=>{if(xp>=n)l=i+1});return l};

const CLASSES={
 paladin:{name:'Paladin',blurb:'Endures, mends, and answers wrong with light. Forgiving to learn with, fearsome when mastered.',
  titles:['Squire','Oathbearer','Shieldwarden','Knight of Grounding','Crusader of the Link','Templar of the Forge','Lightkeeper','High Paladin','Exemplar','Champion of the A+ Order'],
  abil:[[1,'Divine Shield','The first wrong answer in each battle costs no hearts.',{shields:1}],[3,'Lay on Hands','Once per battle, restore 2 hearts.',{heal:1}],[4,'Sacred Oath','Swear an oath that changes how you fight. Paladins only.',{}],[5,'Holy Smite','Every third correct answer in a row strikes twice.',{smite:3}]],
  trees:[['Protection',[['Bulwark','+1 heart.',{hearts:1}],['Holy Ward','Guard blocks all the harm of a wrong answer.',{guardFull:1}],['Aegis Unbroken','Breaking a foe renews Divine Shield.',{breakShield:1}]]],
         ['Grace',[['Merciful Light','Breaking a foe heals 1 heart.',{breakHeal:1}],['Patient Teacher','Hints never reduce XP, and one battle hint is free.',{hintXp:1,hint:1}],['Second Dawn','Once per battle, survive a fatal blow with 1 heart.',{last:1}]]],
         ['Retribution',[['Judgment','+4 power.',{pow:4}],['Zeal','Begin battle with +1 Boost.',{bp:1}],['Dawnbringer','Broken foes take triple damage.',{brokenMul:1}]]]]},
 wizard:{name:'Wizard',blurb:'Unmakes false answers and ends fights in fire. Fragile, clever, dramatic.',
  titles:['Apprentice','Rune-Reader','Packet Mage','Adept of Addresses','Conjurer of Volts','Magus of the Core','Cloudbinder','Archmage','Loremaster','Grand Magus of the A+ Order'],
  abil:[[1,'Banish','Twice per battle, banish a wrong answer.',{banish:2}],[3,'Deep Reserves','Two more charges of Banish.',{banish:2}],[5,'Fireball','Once per battle: the next correct answer does triple damage and breaks 2 extra shields.',{fire:1}]],
  trees:[['Evocation',[['Kindling','+4 power.',{pow:4}],['Searing Focus','15% chance of a critical hit.',{crit:15}],['Twin Flame','A second Fireball.',{fire:1}]]],
         ['Abjuration',[['Mage Armour','+1 heart.',{hearts:1}],['Mirror Image','15% chance to avoid harm.',{dodge:15}],['Contingency','Once per battle, survive a fatal blow.',{last:1}]]],
         ['Divination',[['Scholar\'s Eye','+10% XP.',{xp:10}],['Unseen Hand','One more Banish.',{banish:1}],['Foresight','Begin with +1 Boost and a free hint.',{bp:1,hint:1}]]]]},
 rogue:{name:'Rogue',blurb:'Finds the weak point and strikes there. Slips past what cannot be answered.',
  titles:['Cutpurse','Lockpick','Port Prowler','Shadow of the Switch','Cable-Cutter','Nightblade','Ghost in the Shell','Master Thief','Phantom','Unseen Hand of the A+ Order'],
  abil:[[1,'Backstab','Hits on a weak point do half again as much damage.',{backstab:1}],[3,'Evasion','30% chance to avoid the harm of a wrong answer.',{dodge:30}],[5,'Shadowstep','Twice per battle, slip away from a question unharmed.',{skip:2}]],
  trees:[['Assassin',[['Honed Edge','+4 power.',{pow:4}],['Find the Gap','Weak points lose 1 more shield.',{weak:1}],['Deathmark','25% chance of a critical hit.',{crit:25}]]],
         ['Shadow',[['Soft Step','+10% evasion.',{dodge:10}],['Smoke','One more Shadowstep.',{skip:1}],['Cheat Death','Once per battle, survive a fatal blow.',{last:1}]]],
         ['Fortune',[['Light Fingers','+25% gold.',{gold:25}],['Opening Move','Begin with +1 Boost.',{bp:1}],['Long Con','Foes stay Broken one turn longer.',{brkTurns:1}]]]]},
 ranger:{name:'Ranger',blurb:'Tough and patient. Each right answer makes the next one hit harder.',
  titles:['Wanderer','Pathfinder','Signal-Tracker','Warden of the Web','Beast-Caller','Forge-Scout','Skystrider','Master Hunter','Stormwarden','Far Eye of the A+ Order'],
  abil:[[1,'Hardy','+1 heart, always.',{hearts:1}],[3,'Volley','Each correct answer in a row adds 15% damage, up to 60%.',{streak:15}],[5,'Keen Eye','Once per battle, see through two wrong answers.',{eye:1}]],
  trees:[['Marksman',[['Heavy Draw','+4 power.',{pow:4}],['True Flight','Volley adds 10% more each time.',{streak:10}],['Pinning Shot','Foes stay Broken one turn longer.',{brkTurns:1}]]],
         ['Survival',[['Trail-Hardened','+1 heart.',{hearts:1}],['Field Dressing','Breaking a foe heals 1 heart.',{breakHeal:1}],['Not Today','Once per battle, survive a fatal blow.',{last:1}]]],
         ['Cunning',[['Tracker','+10% XP.',{xp:10}],['Sharp Sight','One more Keen Eye.',{eye:1}],['Ambush','Begin with +2 Boost.',{bp:2}]]]]}
};
const OATHS={devotion:['Oath of Devotion','+1 heart, and Lay on Hands restores 2 more.',{hearts:1}],
 vengeance:['Oath of Vengeance','After you lose hearts, your next correct answer hits for double.',{}],
 wisdom:['Oath of Wisdom','+20% XP, and one free hint in every battle.',{xp:20,hint:1}]};

const GEAR={};
const G=(slot,cls,rows)=>rows.forEach((r,i)=>{const id=slot[0]+(cls?cls.slice(0,2):'')+i;GEAR[id]={id,slot,cls,tier:r[4]??i,name:r[0],desc:r[1],k:r[2],cost:r[3]}});
const wp=[[{pow:2},'+2 power',40],[{pow:5},'+5 power',110],[{pow:8,crit:5},'+8 power, 5% critical',210],[{pow:12,crit:10},'+12 power, 10% critical',340]];
const W=(cls,names)=>G('weapon',cls,names.map((n,i)=>[n,wp[i][1],wp[i][0],wp[i][2]]));
W('paladin',['Squire\'s Longsword','Grounded Greatsword','Fuser-Forged Blade','Dawn, the Sixth Step']);
W('wizard',['Ash Wand','Staff of Name Resolution','Laser-Etched Rod','Sceptre of the Bare Metal']);
W('rogue',['Plastic Spudger','Paired Crimpers','Knives of Cold Light','Null and Void']);
W('ranger',['Yew Bow','Webstring Recurve','Emberhorn Longbow','Single-Mode, the Far Bow']);
G('armour','',[['Antistatic Coat','10% chance to avoid harm',{dodge:10},50],['Shielded Mail','+1 heart',{hearts:1},130],['Heat-Sink Plate','+1 heart, 10% chance to avoid harm',{hearts:1,dodge:10},230],['Redundant Aegis','+2 hearts',{hearts:2},360]]);
G('charm','',[['Coin of Interest','+25% gold',{gold:25},60],['Reader\'s Lens','+10% XP and a free hint each battle',{xp:10,hint:1},120],['Charged Capacitor','Begin battle with +1 Boost',{bp:1},180],['Eye of the Tester','Weak points lose 1 more shield',{weak:1},300]]);

const RUNES={ // boss flavour: the intents each one uses
 vitrion:['strike','strike','harden'],arachnet:['strike','snare','strike','heavy'],ferrum:['harden','heavy','strike','heavy'],
 nimbus:['drain','strike','snare','heavy'],blight:['strike','heavy','drain','harden','heavy'],wraith:['strike','strike','drain'],examiner:['strike']};
const INTENT={strike:['Strike','A miss costs 1 heart.'],heavy:['Crushing blow','A miss costs 2 hearts. Guard is wise.'],harden:['Hardening','Regains 1 shield unless you hit its weak point. A miss costs 1 heart.'],
 drain:['Draining','Steals 1 Boost unless you hit its weak point. A miss costs 1 heart.'],snare:['Snare','No Boost next turn unless you hit its weak point. A miss costs 1 heart.'],broken:['Broken','It cannot act. Strike now for double damage.']};
