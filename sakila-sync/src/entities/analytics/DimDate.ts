import { Entity, PrimaryColumn, Column } from "typeorm";

@Entity("dim_date")
export class DimDate {
    @PrimaryColumn()
    date_key!: number;

    @Column()
    date!: string;

    @Column()
    year!: number;

    @Column()
    quarter!: number;

    @Column()
    month!: number;

    @Column()
    day_of_month!: number;

    @Column()
    day_of_week!: number;

    @Column()
    is_weekend!: number;
}