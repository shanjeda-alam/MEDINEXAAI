import { createServerFn } from "@tanstack/react-start";
import { fetchDoctors, fetchHospitals, fetchSettings, fetchSpecialties } from "./directory.server";

export const getHospitals = createServerFn({ method: "GET" }).handler(async () => fetchHospitals());
export const getDoctors = createServerFn({ method: "GET" }).handler(async () => fetchDoctors());
export const getSpecialties = createServerFn({ method: "GET" }).handler(async () => fetchSpecialties());
export const getSettings = createServerFn({ method: "GET" }).handler(async () => fetchSettings());
