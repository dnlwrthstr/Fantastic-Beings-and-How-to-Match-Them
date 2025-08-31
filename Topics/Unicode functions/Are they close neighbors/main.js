const readline = require('readline');

/* Do not change code above */

function sequentialCharTest(str) {
  //Write your code here
}

/* Do not change code below */

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.on('line', (input) => {
  const result = sequentialCharTest(input);
  console.log(result);
});