import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("city")
export class City {
    @PrimaryGeneratedColumn()
    city_id!: number;

    @Column()
    city!: string;

    @Column()
    country_id!: number;

    @Column()
    last_update!: Date;
}