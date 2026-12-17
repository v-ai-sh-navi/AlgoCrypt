import time,hmac,hashlib,json,httpx
from .config import s
class Delta:
    async def req(self,method,path,auth=False,payload=None):
        body=json.dumps(payload,separators=(",",":")) if payload is not None else ""
        headers={}
        if auth:
            if not s.key or not s.secret: raise RuntimeError("Delta API key/secret not configured in backend/.env")
            ts=str(int(time.time())); sig=hmac.new(s.secret.encode(),(method.upper()+ts+path+body).encode(),hashlib.sha256).hexdigest()
            headers={"api-key":s.key,"timestamp":ts,"signature":sig,"Content-Type":"application/json"}
        async with httpx.AsyncClient(timeout=12) as c:r=await c.request(method,s.base+path,content=body or None,headers=headers)
        try:d=r.json()
        except:d={"raw":r.text}
        if r.is_error: raise RuntimeError(f"Delta HTTP {r.status_code}: {d}")
        return d
    async def ticker(self,symbol): return await self.req("GET",f"/v2/tickers/{symbol}")
    async def products(self): return await self.req("GET","/v2/products")
    async def balances(self): return await self.req("GET","/v2/wallet/balances",True)
    async def positions(self): return await self.req("GET","/v2/positions/margined",True)
    async def order(self,payload): return await self.req("POST","/v2/orders",True,payload)
