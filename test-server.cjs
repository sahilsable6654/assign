const http = require('http');
const server = http.createServer((req, res) => {
  res.end('Hello from Node.js!');
});
server.listen(9000, '0.0.0.0', () => {
  console.log('Server running on port 9000');
});
