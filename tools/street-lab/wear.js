    const {matrices,fields,doors,sizes,lightMatrix,haze}=a.daylightInputs
    gl.uniform4fv(u['soleSamples[0]'],a.daylightInputs.soleSamples)
    gl.uniform1f(u.deck,a.deck)
    bind(9,gl.TEXTURE_2D_ARRAY,a.daylightInputs.surface);gl.uniform1i(u.roadLayer,9)
    gl.uniform3fv(u.skyTint,a.sky);gl.uniform1f(u.haze,haze)
    gl.uniform1f(u.water,a.water);gl.uniform1i(u.mirror,+mirror)
    gl.uniform4f(u.climate,a.day,a.light,a.dust,a.wet)
    gl.uniformMatrix4fv(u.roof,false,a.roofVP);gl.uniform1i(u.roofTex,10)
    gl.uniformMatrix4fv(u.detail,false,a.local);gl.uniform1i(u.detailTex,4)
    gl.uniformMatrix4fv(u.light,false,lightMatrix);gl.uniform1i(u.lightTex,3)
    gl.uniformMatrix4fv(u.bodyVP,false,a.shadow)
    bind(11,texture,shadow.texture);gl.uniform1i(u.body,11)
    gl.uniform4fv(u['doors[0]'],doors);gl.uniform1fv(u['sizes[0]'],sizes)
    gl.uniformMatrix4fv(u['apertureVP[0]'],false,matrices)
    // Actor colour and bone palette own 0 and 1. Street restores its own
    // textures on the next pass, including when the puddle pass runs first.
    for(let i=0;i<4;i++){
      bind(5+i,texture,fields[i].depth.texture)
      gl.uniform1i(u['side'+i],5+i)
    }
