// A worker per run gives expensive user queries a time limit and a fresh database.
function queryLocally(query, data) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('./query-worker.js');
    const timer = setTimeout(() => finish({error: 'Query took too long. Try filtering your rows.'}), 20000);
    function finish(result) {
      clearTimeout(timer);
      worker.terminate();
      if (result.error) reject(new Error(result.error));
      else resolve(result);
    }
    worker.onmessage = event => finish(event.data);
    worker.onerror = () => finish({error: 'Could not load SQLite. Reload the page and try again.'});
    worker.postMessage({query, data});
  });
}
