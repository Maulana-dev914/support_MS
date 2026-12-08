import { SlaService } from "./sla.service";
describe("SlaService business calendar calculation", () => {
  const service = new SlaService({} as never);
  const calendar = {
    timezone: "Africa/Maputo",
    hours: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, startTime: "09:00", endTime: "17:00", active: true })),
    holidays: [{ date: new Date("2026-12-07T00:00:00.000Z") }],
  };
  it("skips weekends and configured holidays when calculating business minutes", async () => {
    const due = await (service as unknown as { addWorkingMinutes: (start: Date, minutes: number, calendar: typeof calendar) => Promise<Date> })
      .addWorkingMinutes(new Date("2026-12-04T14:00:00.000Z"), 120, calendar);
    expect(due.toISOString()).toBe("2026-12-08T08:00:00.000Z");
  });
});