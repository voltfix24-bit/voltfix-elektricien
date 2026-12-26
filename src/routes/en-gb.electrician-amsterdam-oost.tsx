import { createFileRoute } from "@tanstack/react-router";
import { LocationPage, locationHead } from "@/components/location-page";

export const Route = createFileRoute("/en-gb/electrician-amsterdam-oost")({
  head: () => locationHead("/en-gb/electrician-amsterdam-oost"),
  component: () => <LocationPage path="/en-gb/electrician-amsterdam-oost" />,
});
