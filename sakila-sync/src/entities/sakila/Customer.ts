import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("customer")
export class Customer {
    @PrimaryGeneratedColumn()
    customer_id!: number;

    @Column()
    store_id!: number;

    @Column()
    first_name!: string;

    @Column()
    last_name!: string;

    @Column({ nullable: true })
    email!: string;

    @Column()
    address_id!: number;

    @Column()
    active!: number;

    @Column()
    last_update!: Date;
}