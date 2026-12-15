import type { Services } from "@/services";
import { apiAuthenticationService } from "./authentication-service";
import { apiCustomerService } from "./customer-service";
import { apiEmployeeService } from "./employee-service";
import { apiProductService } from "./product-service";
import { apiCartService } from "./cart-service";

/** Implementación de los servicios que llama al backend real. */
export const apiServices: Services = {
  authentication: apiAuthenticationService,
  customers: apiCustomerService,
  employees: apiEmployeeService,
  products: apiProductService,
  cart: apiCartService,
};