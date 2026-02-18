import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("country")
export class Country {
    @PrimaryGeneratedColumn()
    country_id!: number;

    @Column()
    country!: string;

    @Column()
    last_update!: Date;
}