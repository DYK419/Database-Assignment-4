import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("actor")
export class Actor {
    @PrimaryGeneratedColumn()
    actor_id!: number;

    @Column()
    first_name!: string;

    @Column()
    last_name!: string;

    @Column()
    last_update!: Date;
}