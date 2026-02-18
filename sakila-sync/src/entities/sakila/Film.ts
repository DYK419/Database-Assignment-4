import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("film")
export class Film {
    @PrimaryGeneratedColumn()
    film_id!: number;

    @Column()
    title!: string;

    @Column({ nullable: true })
    description!: string;

    @Column({ nullable: true })
    release_year!: number;

    @Column()
    language_id!: number;

    @Column()
    rental_duration!: number;

    @Column("decimal", { precision: 4, scale: 2 })
    rental_rate!: number;

    @Column({ nullable: true })
    length!: number;

    @Column("decimal", { precision: 5, scale: 2 })
    replacement_cost!: number;

    @Column({ nullable: true })
    rating!: string;

    @Column()
    last_update!: Date;
}