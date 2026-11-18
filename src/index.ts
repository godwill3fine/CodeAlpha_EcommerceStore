interface User {
    username: string;
    id: number;
}

function greet(user: User): string {
    return `Hello ${user.username}! Your ID is ${user.id}.`;
}

const currentUser: User = { id: 1, username: "Godwill"};
console.log(greet(currentUser));
