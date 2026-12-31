
// This gallery's authored curation and independent motion profile. The viewport engine has no museum-specific IDs.
const opening = {
  centerHint: 'renaissance/madonna-and-child-with-seraphim-and-cherubim',
  fallbackHints: ['post-impressionism/met-436535'],
  room: [
    [-2,-1,'renaissance/portrait-of-a-princess'],[-2,0,'renaissance/saint-lawrence-enthroned-with-saints-and-donors'],[-2,1,'renaissance/profile-portrait-of-a-young-man'],
    [-1,-1,'renaissance/madonna-of-humility'],[-1,0,'renaissance/portrait-of-a-man-andrea-del-castagno'],[-1,1,'renaissance/the-baptism-of-christ-piero-della-francesca'],
    [0,-1,'renaissance/the-good-thief-saint-dismas'],[0,0,'renaissance/madonna-and-child-with-seraphim-and-cherubim'],[0,1,'renaissance/agony-in-the-garden'],
    [1,-1,'renaissance/the-infant-savior'],[1,0,'renaissance/portrait-of-a-man-domenico-ghirlandaio'],[1,1,'renaissance/virgin-and-child-neri-di-bicci'],
    [2,-1,'renaissance/portrait-of-a-young-woman'],[2,0,'renaissance/saint-jerome-in-his-study'],[2,1,'renaissance/madonna-and-child-giovanni-bellini-20459023']
  ]
};
export const galleryProfiles={
  'museum-wall':{
    layout:{cellW:330,cellH:314,maxW:284,maxH:254,horizontalWrap:true,verticalWrap:true,opening},
    physics:{wheelGain:1.42,wheelMs:875,releaseMs:780,dragFollowMs:108,touchFollowMs:86,flingMs:270,touchFlingMs:105,railGain:6.25},
    motion:{
      entry:{centerMs:320,sideStart:110,verticalStart:300,slideMs:690,arcStart:780,arcMs:650,outerStart:1175,outerStep:65,outerMs:475,chromeStart:1310,chromeMs:440,duration:2050},
      swap:{outMs:690,inMs:780,staggerMs:31},
      lens:{panMax:.068,zoomMax:.072,reference:21,riseMs:54,fallMs:125,bendPx:18,mobileFactor:.80,edgeFade:.23,loadFadeMs:210},
    }
  }
};
export function resolveProfile(id){return galleryProfiles[id]||galleryProfiles['museum-wall']}
