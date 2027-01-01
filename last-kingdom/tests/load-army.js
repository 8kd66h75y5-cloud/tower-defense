(()=>{
 const groups=Array.from({length:5},(_,i)=>({mode:1,x:KX-540,y:KY+(i-2)*95}));
 const units=Array.from({length:M},(_,i)=>({id:i+1,k:i%5,g:Math.floor(i/20),x:KX-540+(i%5)*16,y:KY+(Math.floor(i/20)-2)*95+Math.floor(i%20/5)*17,hp:1,cd:0,exit:0,angle:Math.PI}));
 army.restore({version:1,camp:{x:KX-240,y:KY+100,level:5,ticks:0},group:0,serial:M,timer:0,groups,units,queue:[]});
 routes();
})()
