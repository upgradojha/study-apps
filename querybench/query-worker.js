/* A read-only SQLite playground. Each statement sees only workbook rows. */
const names=['customers','orders','order_items','products','employees'];
function splitQueries(sql){
 const tokens=sql.match(/'(?:[^']|'')*'|"(?:[^"]|"")*"|\[(?:[^\]])*\]|`[^`]*`|--[^\n]*|\/\*[\s\S]*?\*\/|;|[^'"\[\x60;/-]+|[\s\S]/g)||[];
 const parts=[];let current='';for(const t of tokens){if(t===';'){if(current.trim())parts.push(current.trim());current=''}else current+=t.startsWith('--')||t.startsWith('/*')?' ':t}if(current.trim())parts.push(current.trim());return parts;
}
function execute(query, db, dataset){
 if(typeof query!=='string'||query.length>24000)throw Error('Enter a query under 24,000 characters.');
 const parts=splitQueries(query);if(!parts.length||parts.length>6)throw Error('Enter one to six SELECT statements.');
 const ctes=names.map((n,i)=>n+' AS MATERIALIZED (SELECT '+dataset[n][0].map((c,j)=>"json_extract(value,'$["+j+"]') AS "+c).join(',')+' FROM json_each(?'+(i+1)+'))').join(',');
 const params=names.map(n=>JSON.stringify(dataset[n].slice(1))),results=[];
 for(const text of parts){if(!/^(select|with)\b/i.test(text))throw Error('Use a read-only SELECT query.');const sql='WITH '+ctes+' SELECT * FROM (\n'+text+'\n) LIMIT 10001';
   const stmt = db.prepare(sql);
   try {
     stmt.bind(params);
     const columns = stmt.getColumnNames(), rows = [];
     let count = 0;
     while (stmt.step()) {
       if (++count > 10000) throw Error('Result exceeds 10,000 rows. Narrow your query.');
       if (count <= 50) rows.push(stmt.get());
     }
     results.push({columns,count,rows});
   } finally { stmt.free(); }
 }
 return results;
}
importScripts('./sql-wasm.js');
self.onmessage = async event => {
  let db;
  try {
    const SQL = await initSqlJs({locateFile: file => new URL(file, self.location.href).href});
    db = new SQL.Database();
    db.run('PRAGMA query_only=ON');
    const {query, data} = event.data;
    self.postMessage({results: execute(query,db,data)});
  } catch (error) {
    self.postMessage({error:error.message || 'Could not run this query.'});
  } finally { if (db) db.close(); }
};
