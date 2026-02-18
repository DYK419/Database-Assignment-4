import { Entity, PrimaryColumn, Column } from "typeorm";

@Entity("film_category")
export class FilmCategory {
    @PrimaryColumn()
    film_id!: number;

    @PrimaryColumn()
    category_id!: number;

    @Column()
    last_update!: Date;
}