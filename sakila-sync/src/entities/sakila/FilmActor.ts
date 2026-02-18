import { Entity, PrimaryColumn, Column } from "typeorm";

@Entity("film_actor")
export class FilmActor {
    @PrimaryColumn()
    actor_id!: number;

    @PrimaryColumn()
    film_id!: number;

    @Column()
    last_update!: Date;
}