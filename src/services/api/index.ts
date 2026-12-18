import type { Services } from "@/services";
import { apiAuthenticationService } from "./authentication-service";
import { apiCustomerService } from "./customer-service";
import { apiEmployeeService } from "./employee-service";
import { apiProductService } from "./product-service";
import { apiCartService } from "./cart-service";
import { apiOrderService } from "./order-service";
import { apiReportService } from "./report-service";

/** Implementación de los servicios que llama al backend real. */
export const apiServices: Services = {
  authentication: apiAuthenticationService,
  customers: apiCustomerService,
  employees: apiEmployeeService,
  products: apiProductService,
  cart: apiCartService,
  orders: apiOrderService,
  reports: apiReportService,
};