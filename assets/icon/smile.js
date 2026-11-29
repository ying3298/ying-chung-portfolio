/* Tab icon: a small smiley that blinks and smiles wider now and then. Drawn on a canvas and swapped in as the favicon. */
(function(){
  var S=64,c=document.createElement('canvas');c.width=c.height=S;var x=c.getContext('2d');if(!x||!c.toDataURL)return;
  function draw(blink,grin){
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);var k=c.width/S;x.setTransform(k,0,0,k,0,0);
    if(window.__smileBg){x.fillStyle='#fff';x.fillRect(0,0,S,S)}
    x.fillStyle=x.strokeStyle='#000';x.lineCap='round';
    [17,47].forEach(function(ex){
      if(blink){x.lineWidth=6;x.beginPath();x.moveTo(ex-6,22);x.quadraticCurveTo(ex,26,ex+6,22);x.stroke()}
      else{x.beginPath();x.ellipse(ex,21,5.5,8,0,0,7);x.fill()}
    });
    x.lineWidth=6.5;x.beginPath();x.moveTo(7,41);x.quadraticCurveTo(32,41+(grin?30:22),57,41);x.stroke();
  }
  window.__smileDraw=draw;window.__smileCanvas=c;
  if(window.__smileOnly)return;
  var link=document.querySelector('link[rel="icon"]');if(!link){link=document.createElement('link');link.rel='icon';document.head.appendChild(link)}
  link.type='image/png';
  function put(b,g){draw(b,g);link.href=c.toDataURL('image/png')}
  put(0,0);
  var frames=[[1,0],[0,0],[0,1],[0,1],[1,1],[0,1],[0,0]];
  function play(){var i=0;(function step(){if(i>=frames.length)return;put(frames[i][0],frames[i][1]);i++;setTimeout(step,i===1?110:i<4?160:260)})()}
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  setInterval(play,3400);setTimeout(play,900);
})();
