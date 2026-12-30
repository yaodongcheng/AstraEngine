// A pusher has fixed handle targets, a narrower stance and its own hip-depth
// estimate. Keep the cart's swivel and the first short accelerating step.
export function plantCart(a,cache,f,s,nominal,c,d,q,correct){
 if(!a.cart||cache.reset||cache.hold||cache.pivot||cache.stop!==undefined||
    !f.anchor&&q>.81&&a.strength<.38&&a.strength>cache.strength)return
 const width=a.width||1,n=nominal/width
 const oldX=f.X,oldY=n+f.Y,oldPush=f.push,oldTurn=f.turn
 correct(a,cache,f,s,nominal,c,d,q)
 if(f.X===oldX&&n+f.Y===oldY&&f.push===oldPush&&f.turn===oldTurn)return
 const {cos,sqrt,max,min,PI}=Math
 const strength=a.strength||0
 const depth=.775-f.lift-strength*(.012+.052*cos(2*PI*q)**2+.105*f.swing)
 const oldRadius=oldX*oldX+oldY*oldY
 const drop=depth-.07*oldPush-sqrt(max(.20,.772**2-oldRadius))
 const X=f.X,Y=n+f.Y,r2=X*X+Y*Y
 // Solve the extra heel roll against the existing 70 mm/rad cart model.
 // If full roll cannot supply that reach, shorten only the free leg.
 if(q>.5&&q<.71&&Y<-.1){
  const gain=min(1,(q-.5)/.045,(.71-q)/.08,(-.1-Y)/.06)
  const want=(depth-sqrt(max(.20,.772**2-r2))-max(0,drop))/.07
  f.push+=gain*gain*(3-2*gain)*max(0,min(.46,want)-f.push)
 }
 const span=.772**2-(depth-.07*f.push-max(0,drop))**2
 if(r2>span&&r2>0){
  const ratio=sqrt(max(0,span)/r2)
  f.X=ratio*X;f.Y=ratio*Y-n
  const front=nominal+f.Y*width,right=(s*.103+f.X)*width
  f.lastX=a.x+front*c+right*d;f.lastY=a.y+front*d-right*c
 }
}
