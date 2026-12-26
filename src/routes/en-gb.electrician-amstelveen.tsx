import { createFileRoute } from "@tanstack/react-router";
import { LocationPage, locationHead } from "@/components/location-page";

export const Route = createFileRoute("/en-gb/electrician-amstelveen")({
  head: () => locationHead("/en-gb/electrician-amstelveen"),
  component: () => <LocationPage path="/en-gb/electrician-amstelveen" />,
});
