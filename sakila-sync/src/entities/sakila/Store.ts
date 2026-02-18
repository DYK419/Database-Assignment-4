import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("store")
export class Store {
    @PrimaryGeneratedColumn()
    store_id!: number;

    @Column()
    manager_staff_id!: number;

    @Column()
    address_id!: number;

    @Column()
    last_update!: Date;
}