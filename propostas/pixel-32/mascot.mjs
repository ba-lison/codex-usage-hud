// Integer coordinates keep the 32 × 32 drawing crisp at whole-number scales.
export function pixelMascot(state='idle',frame=0,principal=true){
  const palette={ink:'#182847',edge:'#2d438b',deep:'#3553bf',shade:'#4666db',blue:'#5d80f5',light:'#85a7ff',glint:'#b6ceff',screen:'#182d56',screenShade:'#213d72',cyan:'#a0efe8',gold:'#d7ac58',goldLight:'#ffe1a0',paper:'#d7e3f5',paperShade:'#96adcf',mint:'#9bd3b4',red:'#e6a0aa'};
  let art='';
  const r=(x,y,w,h,color)=>{art+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(palette[color]||color)+'"/>';};
  const work=['reading','editing','terminal','web','agents'].includes(state),blink=state==='idle'&&frame%6===5;
  // Hood silhouette, separated hands and boots, lit from the upper left.
  r(9,7,14,1,'ink');r(6,8,20,2,'ink');r(4,10,24,11,'ink');r(6,21,20,2,'ink');r(9,23,14,1,'ink');
  r(9,8,13,1,'glint');r(7,9,18,2,'light');r(5,11,22,8,'blue');r(6,19,20,2,'shade');r(8,21,16,2,'deep');
  r(5,12,2,5,'light');r(25,12,2,7,'shade');r(24,19,2,2,'deep');r(8,10,15,2,'blue');r(22,9,2,1,'blue');
  r(8,12,16,9,'edge');r(9,12,14,1,'screenShade');r(8,13,16,7,'screen');r(9,20,14,1,'screenShade');
  if(state==='interrupted'){for(const x of [10,18]){r(x,14,1,1,'red');r(x+3,14,1,1,'red');r(x+1,15,2,2,'red');r(x,17,1,1,'red');r(x+3,17,1,1,'red');}}
  else if(state==='done'){r(10,15,1,1,'cyan');r(11,14,2,1,'cyan');r(13,15,1,1,'cyan');r(18,15,1,1,'cyan');r(19,14,2,1,'cyan');r(21,15,1,1,'cyan');}
  else if(state==='waiting'){r(10,14,3,3,'cyan');r(19,14,3,3,'cyan');r(11,14,1,1,'paper');r(20,14,1,1,'paper');}
  else if(state==='thinking'){r(10,15,4,1,'cyan');r(19,15,4,1,'cyan');r(12,16,2,1,'cyan');r(21,16,2,1,'cyan');}
  else if(blink||state==='compacting'){r(10,16,4,1,'cyan');r(19,16,4,1,'cyan');}
  else {r(11,14,1,1,'cyan');r(12,15,1,1,'cyan');r(13,16,1,1,'cyan');r(12,17,1,1,'cyan');r(11,18,1,1,'cyan');r(18,18,4,1,'cyan');}
  if(state==='reading'){r(9,14,6,5,'paperShade');r(18,14,6,5,'paperShade');r(10,15,4,3,'screen');r(19,15,4,3,'screen');r(15,15,3,1,'paperShade');r(11,16,2,1,'cyan');r(20,16,2,1,'cyan');}
  r(10,24,12,5,'ink');r(11,24,10,3,'blue');r(11,27,10,1,'shade');r(12,28,8,1,'deep');r(12,24,7,1,'light');
  r(10,29,5,3,'ink');r(17,29,5,3,'ink');r(11,29,4,2,'shade');r(17,29,4,2,'deep');r(11,29,3,1,'blue');r(17,29,3,1,'shade');
  if(state==='done'){r(5,21,3,3,'ink');r(6,20,3,3,'light');r(7,23,3,3,'ink');r(8,23,2,2,'blue');}
  else if(state==='thinking'){r(8,24,3,4,'ink');r(9,23,3,4,'shade');r(10,21,3,3,'light');}
  else {r(7,24,3,4,'ink');r(8,24,2,3,'shade');r(8,24,1,2,'light');}
  r(22,24,3,4,'ink');r(22,24,2,3,'shade');
  if(!work){r(14,25,1,1,'paper');r(15,26,1,1,'paper');r(14,27,1,1,'paper');r(18,27,2,1,'paper');}
  if(work){
    if(state==='reading'){r(11,25,7,5,'ink');r(12,25,5,4,'paper');r(13,26,3,1,'paperShade');r(13,28,2,1,'paperShade');r(18,25,7,5,'ink');r(19,25,5,4,'paperShade');r(20,26,3,1,'paper');}
    else{r(14,23,12,7,'ink');r(15,23,10,5,'screenShade');r(15,23,10,1,'edge');r(14,29,12,1,'paperShade');r(12,29,14,1,'edge');r(18,25,1,1,'cyan');r(19,26,1,1,'cyan');r(18,27,1,1,'cyan');r(22,27,2,1,'cyan');}
    r(10,27,3,2,'light');r(11,29,2,1,'shade');
  }
  if(principal){
    r(12,3,1,4,'gold');r(19,3,1,4,'gold');r(15,2,2,4,'gold');r(13,5,6,3,'gold');r(12,7,8,1,'goldLight');r(13,5,1,1,'goldLight');r(15,2,1,2,'goldLight');r(19,3,1,1,'goldLight');r(16,6,1,1,'paper');
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true">'+art+'</svg>';
}
