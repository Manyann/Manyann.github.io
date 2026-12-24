(()=>{
const worldPlaces=[
 ['Karyushin',302,89,145,86],['Kaelith',704,103,88,65],["Thok’Raal",1110,143,130,68],['Zargoth',1203,133,66,45],["Ruk’Gar",1205,191,100,70],['Rukthar',1047,200,70,48],['Nazgrom',1187,310,75,46],['Erya',1356,322,62,47],['Ymirith',1415,28,76,58],['Kazelyr',1462,112,83,60],['Thaldris',1660,74,80,47],['Ferrak-Dûm',1582,185,88,52],['Frostholm',1691,208,130,73],['Hurleflot',397,294,75,52],['Thaldrûn',98,400,104,75],['Illyrial',311,419,86,56],["Aran’Loriel",213,487,117,72],['Eryndil',313,537,100,68],['Ormeval',415,641,70,56],['Arathor',648,601,123,100,'city'],['Havre Noir',850,526,108,93],['Octavalis',1010,653,130,92,'octavalis'],['Gorundal',1315,480,135,90],['Alven',1507,512,66,43],['Eirheim',1678,609,145,160],['Calporin',1284,719,71,63],['Althera',662,768,73,55],['Dolgium',732,856,115,68],['Beldhir',882,846,72,49],['Dahrasha',245,789,113,84],['Keshara',373,785,70,50],['Azmira',298,842,61,45],['Rhamu',391,842,112,65],['Karavel',524,852,69,44],['Tazuun',418,924,68,42],["Zha’Rim",573,943,67,44],['Qualasar',280,981,82,56],['Thalassyr',72,1020,87,83],['Valdrakar',1666,922,130,80]
].map(([name,x,y,w,h,child])=>({name,x:x/1800,y:y/1080,w:w/1800,h:h/1080,child,type:'Lieu-dit'}));
const cityPlaces=[
 ['Grand Temple de l’Absolu',798,328,460,330,'temple','Temple'],
 ['Palais royal',242,254,338,275,null,'Bâtiment'],
 ['Quartier des forges',1300,426,236,230,null,'Quartier'],
 ['Grand marché',1080,643,260,165,null,'Marché'],
 ['Cimetière',288,648,200,170,null,'Lieu'],
 ['Chantier naval',558,167,240,125,null,'Bâtiment'],
 ['Port marchand',1135,183,400,155,null,'Port']
].map(([name,x,y,w,h,child,type])=>({name,x:x/1536,y:y/1024,w:w/1536,h:h/1024,child,type}));

const mk=(p,i)=>({...p,id:'p'+i,hidden:false,description:'',secret:'',facts:[],hideLink:false});
const world=worldPlaces.map(mk),city=cityPlaces.map(mk);
const dahrasha=[
 ['Entrée de la pyramide',672,866,184,147,'Accès'],
 ['Marché couvert',912,528,248,153,'Marché'],
 ['Auberge',1187,599,214,155,'Auberge'],
 ['Ateliers',494,584,238,156,'Artisanat'],
 ['Citerne',569,437,166,117,'Point d’eau'],
 ['Sanctuaire',856,248,166,133,'Sanctuaire'],
 ['Quartier résidentiel',1082,385,230,124,'Quartier'],
 ['Accès aux sous-sols',1195,759,124,111,'Accès']
].map(([name,x,y,w,h,type],i)=>mk({name,x:x/1536,y:y/1024,w:w/1536,h:h/1024,type,child:null},i));
const dahrashaWorld=world.find(p=>p.name==='Dahrasha');
dahrashaWorld.child='city-dahrasha';dahrashaWorld.type='Grande ville du désert';
dahrashaWorld.description='Grande ville du désert bâtie à l’intérieur d’une immense pyramide ancienne.';

const capitals=[["Aran’Loriel", "capital-aran-loriel", "Capitale elfique"], ["Rhamu", "capital-rhamu", "Capitale commerciale des Hommes du Sable"], ["Gorundal", "capital-gorundal", "Capitale naine"], ["Eirheim", "capital-eirheim", "Capitale des Valkyries"], ["Thok’Raal", "capital-thok-raal", "Capitale des clans orques"], ["Frostholm", "capital-frostholm", "Capitale de la toundra"], ["Karyushin", "capital-karyushin", "Capitale Samuraï"], ["Valdrakar", "capital-valdrakar", "Capitale de l’île volcanique"]];
const capitalMaps=Object.fromEntries(capitals.map(([name,id])=>[id,{name,image:"assets/"+id+"-v13.webp",places:[]}]));
const descriptions={
 'capital-aran-loriel':'La capitale elfique s’organise autour du grand Arbre-Monde.',
 'capital-rhamu':'La capitale commerciale des Hommes du Sable abrite le Grand Bazar.',
 'capital-gorundal':'La capitale naine est bâtie sous la montagne, autour de ses grandes forges.',
 'capital-eirheim':'La capitale des Valkyries s’élève autour du Palais Céleste.',
 'capital-thok-raal':'La capitale des clans orques est marquée par ses grandes forges de guerre.',
 'capital-frostholm':'La capitale enneigée de la toundra est dominée par la forteresse du Pic de Givre.',
 'capital-karyushin':'La capitale Samuraï présente une architecture d’inspiration japonaise, dominée par le palais du Shogun.',
 'capital-valdrakar':'La capitale de l’île volcanique s’étend entre le volcan, les coulées de lave et les forges du magma.'
};
for(const [name,id,type] of capitals){const p=world.find(p=>p.name===name);p.child=id;p.type=type;p.description=descriptions[id];}
for(const p of world){
 if(p.child==='city'){p.type='Capitale humaine · Ville portuaire';p.facts=[{label:'Royaume',value:'Royaume humain'},{label:'Type',value:'Capitale'},{label:'Population',value:'Non renseignée'},{label:'Dirigeant',value:'Non renseigné'}]}
 else if(p.child==='octavalis'){p.type='Île · Capitale des Aventuriers';p.facts=[{label:'Type',value:'Île'},{label:'Capitale',value:'Octavalis'}]}
 else if(p.child==='city-dahrasha'){p.facts=[{label:'Type',value:'Grande ville'},{label:'Environnement',value:'Désert'}]}
 else if(p.child&&capitalMaps[p.child]){p.facts=[{label:'Type',value:'Capitale'}]}
 else p.facts=[{label:'Type',value:'Non renseigné'},{label:'Royaume',value:'Non renseigné'}];
}
for(const p of city){p.facts=p.child==='temple'?[{label:'Ville',value:'Arathor'},{label:'Organisation',value:'Ordre de l’Absolu'},{label:'Plans',value:'4 niveaux'}]:[{label:'Ville',value:'Arathor'},{label:'Type',value:p.type}];if(p.child==='temple')p.type='Ordre de l’Absolu'}

const approvedCities = [
 [
  "Qualasar",
  "qualasar",
  "Qualasar",
  "Petite ville d’aventuriers",
  "Un gouffre immense entouré d’une petite ville d’aventuriers, avec un chemin circulaire descendant vers un donjon invisible depuis la surface."
 ],
 [
  "Thalassyr",
  "thalassyr",
  "Thalassyr",
  "Cité antique flottante",
  "Une immense cité antique flottante, à dominante dorée, avec un accès sous l’eau."
 ],
 [
  "Tazuun",
  "tazuun",
  "Tazuun",
  "Hameau du désert",
  ""
 ],
 [
  "Zha’rim",
  "zha-rim",
  "Zha’Rim",
  "Grande ville du désert",
  "À l’entrée orientale de la région désertique."
 ],
 [
  "Karavel",
  "karavel",
  "Karavel",
  "Ville moyenne du désert",
  "Ville spécialisée dans le commerce."
 ],
 [
  "Keshara",
  "keshara",
  "Keshara",
  "Petite ville du désert",
  ""
 ],
 [
  "Azmira",
  "azmira",
  "Azmira",
  "Forteresse antique",
  "Petite forteresse antique isolée au milieu des dunes."
 ],
 [
  "Ormeval",
  "ormeval",
  "Ormeval",
  "Grande ville humaine",
  ""
 ],
 [
  "Althera",
  "althera",
  "Althera",
  "Petite ville humaine",
  ""
 ],
 [
  "Belthir",
  "belthir",
  "Beldhir",
  "Village côtier humain",
  ""
 ],
 [
  "Dolgrum",
  "dolgrum",
  "Dolgium",
  "Ville moyenne naine",
  "Ville située à l’intérieur de la montagne."
 ],
 [
  "Eryndiel",
  "eryndiel",
  "Eryndil",
  "Grande ville elfique",
  "Cité organisée autour d’un grand temple."
 ],
 [
  "Illyrial",
  "illyrial",
  "Illyrial",
  "Forteresse antique",
  "Forteresse moyenne en ruines dans la jungle, d’inspiration aztèque."
 ],
 [
  "Thaldrùn",
  "thaldrun",
  "Thaldrûn",
  "Grande ville naine",
  "Cité construite à flanc de montagne."
 ],
 [
  "Havre Noir",
  "havre-noir",
  "Havre Noir",
  "Grande ville pirate",
  "Repaire de pirates et plaque tournante du marché noir mondial, dominée par la demeure du Roi des Pirates."
 ],
 [
  "Hurleflot",
  "hurleflot",
  "Hurleflot",
  "Grande ville humaine",
  ""
 ],
 [
  "Kaelith",
  "kaelith",
  "Kaelith",
  "Grande ville des forgeurs de runes",
  "Antique bastion consacré à la forge et à la forge de runes."
 ],
 [
  "Ruk’gar",
  "ruk-gar",
  "Ruk’Gar",
  "Grande ville orque",
  "Ville circulaire construite autour d’une montagne."
 ],
 [
  "Rukthar",
  "rukthar",
  "Rukthar",
  "Petite ville orque",
  ""
 ],
 [
  "Zargoth",
  "zargoth",
  "Zargoth",
  "Petite ville orque",
  ""
 ],
 [
  "Nazgrom",
  "nazgrom",
  "Nazgrom",
  "Petite ville orque",
  ""
 ],
 [
  "Erya",
  "erya",
  "Erya",
  "Hameau humain",
  ""
 ],
 [
  "Alven",
  "alven",
  "Alven",
  "Petite ville humaine",
  ""
 ],
 [
  "Caldorin",
  "caldorin",
  "Calporin",
  "Ville moyenne humaine",
  ""
 ],
 [
  "Ymirith",
  "ymirith",
  "Ymirith",
  "Grande ville des glaces",
  "Ville presque au sommet de la montagne, dotée d’un immense palais de glace."
 ],
 [
  "Thaldris",
  "thaldris",
  "Thaldris",
  "Petite ville humaine",
  ""
 ],
 [
  "Ferrak-Dûm",
  "ferrak-dum",
  "Ferrak-Dûm",
  "Ville moyenne des nains des glaces",
  "Ville souterraine à l’intérieur d’une grotte glacée."
 ],
 [
  "Kazelyr",
  "kazelyr",
  "Kazelyr",
  "Grande mine",
  ""
 ]
];
const approvedMaps = {};
for(const [name,slug,previous,type,description] of approvedCities){
 const p=world.find(p=>p.name===previous);
 if(!p)throw Error('Marqueur introuvable : '+previous);
 const id='city-'+slug;
 p.name=name;p.child=id;p.type=type;p.description=description;
 p.facts=[{label:'Type',value:type}];
 approvedMaps[id]={name,image:'assets/'+id+'.webp',places:[]};
}
const octavalisCapital=mk({name:'Octavalis — Capitale des Aventuriers',x:350/1536,y:674/1024,w:300/1536,h:210/1024,child:'capital-octavalis',type:'Capitale des Aventuriers'},0);
octavalisCapital.description='Capitale octogonale composée de huit quartiers distincts, dirigée par les Grands Conseillers.';
octavalisCapital.facts=[{label:'Gouvernance',value:'Grands Conseillers'},{label:'Siège',value:'Chambre du Conseil'},{label:'Quartiers',value:'Commerce, Résidentiel, Culturel, Militaire, Scientifique, Religieux, Aventuriers et Politique'}];
window.ATLAS_INITIAL={version:1,capitalMapsVersion:2,capitalArtVersion:1,mapVisibilityVersion:1,cityAliases:Object.fromEntries(approvedCities.map(([name,slug,previous])=>[previous,name])),installedCityMaps:['city-dahrasha',...Object.keys(approvedMaps)],maps:{
 'city-dahrasha':{name:'Dahrasha',image:'assets/dahrasha.png',places:dahrasha},
 ...capitalMaps,
 ...approvedMaps,
 world:{name:'Carte du monde',image:'assets/world.webp',places:world},
 city:{name:'Arathor',image:'assets/arathor-v13.webp',places:city},
 octavalis:{name:'Île d’Octavalis',image:'assets/octavalis-v13.webp',places:[octavalisCapital]},
 'capital-octavalis':{name:'Octavalis — Capitale des Aventuriers',image:'assets/capital-octavalis-v13.webp',places:[]},
 temple:{name:'Grand Temple de l’Absolu',image:'assets/rdc.png',levelName:'Rez-de-chaussée',levels:['temple-etage','temple-sous-sol','temple-crypte'],places:[]},
 'temple-etage':{name:'Premier étage',image:'assets/etage.png',places:[]},
 'temple-sous-sol':{name:'Sous-sol',image:'assets/sous-sol.png',places:[]},
 'temple-crypte':{name:'Crypte',hidden:true,image:'assets/crypte.png',places:[]}
}};
})();
