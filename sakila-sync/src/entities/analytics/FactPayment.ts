import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("fact_payment")
export class FactPayment {
    @PrimaryGeneratedColumn()
    fact_payment_key!: number;

    @Column()
    payment_id!: number;

    @Column()
    date_key_paid!: number;

    @Column()
    customer_key!: number;

    @Column()
    store_key!: number;

    @Column()
    staff_id!: number;

    @Column("decimal", { precision: 5, scale: 2 })
    amount!: number;
}