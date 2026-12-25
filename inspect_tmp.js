const fs = require('fs');
const lines = fs.readFileSync('index.html', 'utf8').split('\n');
lines.forEach((l, i) => {
  if (/<(script|link|img)[\s>]/.test(l)) {
    console.log((i + 1) + ': ' + l.trim().slice(0, 220));
  }
});
