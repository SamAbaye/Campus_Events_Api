import { Injectable } from '@nestjs/common';
import type { Role } from '../events/events.types.js';


export interface User {
    id: number;
    email: string;
    passwordHash: string;
    roles: Role[];
    refreshHash: string | null;
}
@Injectable()
export class UsersService {
    private users: User[] = [];
    private nextId = 1;

    async findByEmail(email: string): Promise<User | undefined> {
        return this.users.find((user) => user.email === email);
    }

    async findById(id: number): Promise<User | undefined> {
        return this.users.find((user) => user.id === id)
    }

    async create(data: {
        email: string,
        passwordHash: string,
        roles?: Role[],
    }): Promise<User>{
        const user: User = {
            id: this.nextId++,
            email: data.email,
            passwordHash: data.passwordHash,
            roles: data.roles ?? ['STUDENT'],
            refreshHash: null
        }
        this.users.push(user)
        return user
    }
    async setRefreshHash(
        id: number,
        hash: string | null,
    ): Promise<void> {
        const user = await this.findById(id)
        if(user){
            user.refreshHash = hash
        }
        
    }
}
