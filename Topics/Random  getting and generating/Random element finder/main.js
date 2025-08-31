function getRomanNumber(array) {
// Write your code here
    return array[Math.floor(1 + Math.random() * (array.length - 1))];
}