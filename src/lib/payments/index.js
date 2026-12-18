import { createSepPayment, verifySepPayment } from "./sep";
import { createZibalPayment, verifyZibalPayment } from "./zibal";

export function getPaymentGateway(gateway) {
  switch (gateway) {
    case "zibal":
      return {
        createPayment: createZibalPayment,
        verifyPayment: verifyZibalPayment,
      };
    case "sep":
    case "saman":
      return {
        createPayment: createSepPayment,
        verifyPayment: verifySepPayment,
      };
    default:
      throw new Error("Unsupported payment gateway");
  }
}
