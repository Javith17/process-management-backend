import { Column, Entity } from "typeorm";
import { BaseEntity } from "./base.entity";

// Each element of `widgets`: { id: string, widgetKey: string, x: number, y: number, w: number, h: number }
// `id` is a per-placement uuid (generated client-side) so the same widgetKey can be placed more than once.
@Entity('custom_dashboards')
export abstract class CustomDashboardEntity extends BaseEntity {
    @Column({ unique: true })
    name: string;

    @Column({
        name: 'widgets',
        type: 'jsonb',
        default: () => "'[]'",
        nullable: true,
    })
    widgets: [];
}
