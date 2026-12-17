import sqlite3,json,uuid,datetime
DB="algocrypt.db"
def init():
    with sqlite3.connect(DB) as c:c.execute("CREATE TABLE IF NOT EXISTS audit(id TEXT, at TEXT, event TEXT, status TEXT, details TEXT)")
def log(event,status,details):
    init(); row=(str(uuid.uuid4()),datetime.datetime.now(datetime.timezone.utc).isoformat(),event,status,json.dumps(details,default=str))
    with sqlite3.connect(DB) as c:c.execute("INSERT INTO audit VALUES(?,?,?,?,?)",row)
def events(limit=100):
    init()
    with sqlite3.connect(DB) as c: rows=c.execute("SELECT * FROM audit ORDER BY at DESC LIMIT ?",(limit,)).fetchall()
    return [{"id":r[0],"at":r[1],"event":r[2],"status":r[3],"details":json.loads(r[4])} for r in rows]
