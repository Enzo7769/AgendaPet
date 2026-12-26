export class CalendarController {
  constructor({ calendarService }) {
    this.calendarService = calendarService;
  }

  getFeed = (request, response) => {
    const calendarToken = request.params.fileName.replace(/\.ics$/, "");
    response
      .set({ "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=300" })
      .send(this.calendarService.buildFeed(calendarToken));
  };
}
