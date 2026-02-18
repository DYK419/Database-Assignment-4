import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("language")
export class Language {
    @PrimaryGeneratedColumn()
    language_id!: number;

    @Column()
    name!: string;

    @Column()
    last_update!: Date;
}