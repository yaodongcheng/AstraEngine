 // Interpolate the existing depression attribute across the same cell
 // diagonal as terrain.heightAt. Raster water is clamped, depth is not.
 function submerged(x,y,level){
   const u=(x-origin[0])/spacing,v=(y-origin[1])/spacing
   if(u<0||v<0||u>columns-1||v>rows-1)return false
   const i=Math.min(columns-2,Math.floor(u)),j=Math.min(rows-2,Math.floor(v))
   const a=i+j*columns,b=u-i,c=v-j
   const sample=k=>weights[3*k]
   const pit=b+c<=1?sample(a)*(1-b-c)+sample(a+1)*b+sample(a+columns)*c:
     sample(a+1+columns)*(b+c-1)+sample(a+1)*(1-c)+sample(a+columns)*(1-b)
   return level>=water-.0001&&pit>.06&&level-field.heightAt(x,y)+pit/34>.001
 }
