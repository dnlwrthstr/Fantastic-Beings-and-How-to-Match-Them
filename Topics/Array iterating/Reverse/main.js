function reverse(arr) {
    //write your code here
    let revArr = [];
    for (let i = arr.length - 1, j = 0; i >= 0; i--, j++) {
        revArr[j] = arr[i];
    }
    return revArr;
}