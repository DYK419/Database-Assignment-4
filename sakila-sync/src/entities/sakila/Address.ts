import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("address")
export class Address {
    @PrimaryGeneratedColumn()
    address_id!: number;

    @Column({ nullable: true })
    address!: string;

    @Column({ nullable: true })
    district!: string;

    @Column()
    city_id!: number;

    @Column({ nullable: true })
    postal_code!: string;

    @Column({ nullable: true })
    phone!: string;

    @Column()
    last_update!: Date;
}