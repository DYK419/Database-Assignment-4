import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("staff")
export class Staff {
    @PrimaryGeneratedColumn()
    staff_id!: number;

    @Column()
    first_name!: string;

    @Column()
    last_name!: string;

    @Column()
    address_id!: number;

    @Column()
    store_id!: number;

    @Column()
    last_update!: Date;
}