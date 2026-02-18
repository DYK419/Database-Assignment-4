import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("payment")
export class Payment {
    @PrimaryGeneratedColumn()
    payment_id!: number;

    @Column()
    customer_id!: number;

    @Column()
    staff_id!: number;

    @Column()
    rental_id!: number;

    @Column("decimal", { precision: 5, scale: 2 })
    amount!: number;

    @Column()
    payment_date!: Date;
}