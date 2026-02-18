import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("dim_film")
export class DimFilm {
    @PrimaryGeneratedColumn()
    film_key!: number;

    @Column()
    film_id!: number;

    @Column()
    title!: string;

    @Column({ nullable: true })
    rating!: string;

    @Column({ nullable: true })
    length!: number;

    @Column()
    language!: string;

    @Column({ nullable: true })
    release_year!: number;

    @Column()
    last_update!: string;
}