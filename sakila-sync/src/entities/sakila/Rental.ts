import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("rental")
export class Rental {
    @PrimaryGeneratedColumn()
    rental_id!: number;

    @Column()
    rental_date!: Date;

    @Column()
    inventory_id!: number;

    @Column()
    customer_id!: number;

    @Column({ nullable: true })
    return_date!: Date;

    @Column()
    staff_id!: number;

    @Column()
    last_update!: Date;
}