// Diagnostic plates only. The output has a region number and diffuse shade per
// pixel. No depth, vertex streams, body meshes or texture data leave this pass.
using System;
using System.IO;
using System.IO.Compression;
using System.Numerics;
using System.Runtime.InteropServices;
using System.Collections.Generic;
public sealed class Plate {
    const int Width=480, Height=528;
    readonly float[] depth = new float[Width*Height];
    readonly byte[] pixels = new byte[2*Width*Height];
    readonly Vector3 right,up,forward;
    Vector3 low = new Vector3(float.PositiveInfinity), high = new Vector3(float.NegativeInfinity);
    public Plate(int view) {
        forward = view==0 ? -Vector3.UnitY : view==1 ? Vector3.UnitY : Vector3.Normalize(new Vector3(.94f,-.48f,-.27f));
        right = Vector3.Normalize(Vector3.Cross(forward,Vector3.UnitZ));
        up = Vector3.Cross(right,forward);
        Array.Fill(depth,float.PositiveInfinity);
    }
    public void Measure(Vector3[] vertices) {
        foreach(var v in vertices) {
            var point=new Vector3(Vector3.Dot(v,right),Vector3.Dot(v,up),0);
            low=Vector3.Min(low,point);
            high=Vector3.Max(high,point);
        }
    }
    public float Scale => .90f*Math.Min(Width/(high.X-low.X),Height/(high.Y-low.Y));
    static byte[] Bytes(Array a) {
        if (a.Rank!=1 || Marshal.SizeOf(a.GetType().GetElementType())!=4)
            throw new InvalidDataException("Expected 4 bytes per vertex");
        var pin=GCHandle.Alloc(a, GCHandleType.Pinned);
        try {
            var result=new byte[a.Length*4];
            Marshal.Copy(pin.AddrOfPinnedObject(),result,0,result.Length);
            return result;
        } finally { pin.Free(); }
    }
    public static int[][] Weights(Array joints, Array values) {
        if(joints.Length!=values.Length) throw new InvalidDataException("Skin stream count");
        byte[] bone=Bytes(joints), weight=Bytes(values);
        var sum=new int[256];
        for(int i=0;i<weight.Length;i++) sum[bone[i]]+=weight[i];
        var pairs=new List<int[]>();
        for(int i=0;i<256;i++) if(sum[i]>0) pairs.Add(new int[]{i,sum[i]});
        pairs.Sort((a,b)=>b[1].CompareTo(a[1]));
        return pairs.ToArray();
    }
    static float Edge(Vector3 a,Vector3 b,float x,float y) =>
        (b.X-a.X)*(y-a.Y)-(b.Y-a.Y)*(x-a.X);
    public void Draw(Vector3[] positions,Vector3[] normals,int[] indices,byte region) {
        var p=new Vector3[positions.Length];
        var light=new float[positions.Length];
        Vector3 key=Vector3.Normalize(-.6f*right-.54f*forward+.8f*up);
        var origin=(low+high)*.5f;
        float scale=Scale;
        for(int i=0;i<p.Length;i++) {
            var v=positions[i];
            p[i]=new Vector3(Width*.5f+scale*(Vector3.Dot(v,right)-origin.X),
                Height*.5f-scale*(Vector3.Dot(v,up)-origin.Y),Vector3.Dot(v,forward));
            light[i]=Math.Clamp(.57f+.43f*Vector3.Dot(normals[i],key),.18f,1);
        }
        for(int k=0;k<indices.Length;k+=3) {
            int ia=indices[k],ib=indices[k+1],ic=indices[k+2];
            var a=p[ia]; var b=p[ib]; var c=p[ic];
            float area=Edge(a,b,c.X,c.Y);
            if(Math.Abs(area)<.0001f) continue;
            int x0=Math.Max(0,(int)Math.Min(a.X,Math.Min(b.X,c.X)));
            int y0=Math.Max(0,(int)Math.Min(a.Y,Math.Min(b.Y,c.Y)));
            int x1=Math.Min(Width-1,(int)Math.Max(a.X,Math.Max(b.X,c.X)));
            int y1=Math.Min(Height-1,(int)Math.Max(a.Y,Math.Max(b.Y,c.Y)));
            for(int y=y0;y<=y1;y++) for(int x=x0;x<=x1;x++) {
                float u=Edge(b,c,x+.5f,y+.5f)/area,v=Edge(c,a,x+.5f,y+.5f)/area,w=1-u-v;
                if(u<0 || v<0 || w<0) continue;
                float z=u*a.Z+v*b.Z+w*c.Z;
                int addr=y*Width+x;
                if(z>=depth[addr]) continue;
                depth[addr]=z;
                pixels[2*addr]=region;
                pixels[2*addr+1]=(byte)(255*(u*light[ia]+v*light[ib]+w*light[ic]));
            }
        }
    }
    public string Finish() {
        var bytes=new MemoryStream();
        using(var pack=new ZLibStream(bytes,CompressionLevel.Fastest,true))
            pack.Write(pixels,0,pixels.Length);
        return Convert.ToBase64String(bytes.ToArray());
    }
}
