const originalArr = [3, 6, 0, 1, 4, 6, 8, 112];
// write code here
let createNewArray = (value, start, end) => {
    let newArray = Array.from(originalArr);
    newArray.fill(value,start, end)
    return newArray;
}

//console.log(createNewArray(10000, 3, 6));