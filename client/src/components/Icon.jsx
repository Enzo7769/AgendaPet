import { Dynamic } from "solid-js/web";
import Bug from "lucide-solid/icons/bug";
import CalendarDays from "lucide-solid/icons/calendar-days";
import Camera from "lucide-solid/icons/camera";
import Check from "lucide-solid/icons/check";
import ChevronLeft from "lucide-solid/icons/chevron-left";
import ChevronRight from "lucide-solid/icons/chevron-right";
import Copy from "lucide-solid/icons/copy";
import Download from "lucide-solid/icons/download";
import FileText from "lucide-solid/icons/file-text";
import History from "lucide-solid/icons/history";
import House from "lucide-solid/icons/house";
import LogOut from "lucide-solid/icons/log-out";
import NotebookPen from "lucide-solid/icons/notebook-pen";
import Paperclip from "lucide-solid/icons/paperclip";
import Pencil from "lucide-solid/icons/pencil";
import Phone from "lucide-solid/icons/phone";
import Pill from "lucide-solid/icons/pill";
import Plus from "lucide-solid/icons/plus";
import Printer from "lucide-solid/icons/printer";
import Scale from "lucide-solid/icons/scale";
import ScanLine from "lucide-solid/icons/scan-line";
import Smartphone from "lucide-solid/icons/smartphone";
import Soup from "lucide-solid/icons/soup";
import Stethoscope from "lucide-solid/icons/stethoscope";
import Syringe from "lucide-solid/icons/syringe";
import Trash from "lucide-solid/icons/trash-2";
import TriangleAlert from "lucide-solid/icons/triangle-alert";
import User from "lucide-solid/icons/user-round";
import X from "lucide-solid/icons/x";

const icons = {
  alert: TriangleAlert, attach: Paperclip, back: ChevronLeft, bowl: Soup, bug: Bug, calendar: CalendarDays, camera: Camera,
  check: Check, close: X, copy: Copy, download: Download, edit: Pencil, file: FileText, forward: ChevronRight, history: History,
  home: House, leave: LogOut, note: NotebookPen, phone: Phone, pill: Pill, plus: Plus, print: Printer, scale: Scale, scan: ScanLine,
  smartphone: Smartphone, stethoscope: Stethoscope, syringe: Syringe, trash: Trash, user: User,
};

export function Icon(props) {
  return <Dynamic component={icons[props.name]} size={props.size ?? 24} stroke-width={2.2} aria-hidden="true" class="icon" />;
}
