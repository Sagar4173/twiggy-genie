"""Offline reproducible catalogue audit; Python 3 standard library only."""
import argparse
import collections
import hashlib
import json
import pathlib
import zipfile

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("zip", nargs="?", default="data/twiggy_genie_v1.zip")
    args = parser.parse_args()
    source = pathlib.Path(args.zip)
    with zipfile.ZipFile(source) as archive:
        restaurants, dishes, intents = [
            json.loads(archive.read("twiggy_genie_v1/" + key + ".json"))
            for key in ("restaurants", "dishes", "intents")
        ]
    rs = {r["id"]: r for r in restaurants}
    by_city = collections.defaultdict(list)
    for dish in dishes:
        by_city[rs[dish["restaurant_id"]]["city"]].append(dish)
    conflicts = collections.defaultdict(set)
    for d in dishes:
        conflicts[(d["restaurant_id"], d["name"])].add(d["price"])
    unusual = [
        r["id"] for r in restaurants
        if r["description"] != f'{r["cuisine"]} favourites in {r["city"]}, cooked fresh.'
    ]
    counts = {}
    for city, city_dishes in sorted(by_city.items()):
        counts[city] = {
            "restaurants": sum(r["city"] == city for r in restaurants),
            "open": sum(r["city"] == city and r["is_open"] for r in restaurants),
            "dishes": len(city_dishes),
            "chicken_or_paneer_biryani": sum(any(n in d["name"].lower() for n in ("chicken biryani", "paneer biryani")) for d in city_dishes),
            "chinese_restaurants": sum(r["city"] == city and r["cuisine"] == "Chinese" for r in restaurants),
            "veg_dessert_restaurant_dishes_under_150_no_tree_nut": sum(
                rs[d["restaurant_id"]]["cuisine"] == "Desserts" and d["veg_type"] == "veg"
                and d["price"] < 150 and "tree_nut" not in d["allergens"] for d in city_dishes)
        }
    result = {
        "dataset_sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
        "restaurants": len(restaurants), "dishes": len(dishes), "intents": len(intents),
        "unique_intent_texts": len({i["text"] for i in intents}),
        "unique_restaurant_ids": len(rs),
        "unique_dish_ids": len({d["id"] for d in dishes}),
        "dish_counts_per_restaurant": sorted(set(collections.Counter(d["restaurant_id"] for d in dishes).values())),
        "diet": dict(collections.Counter(d["veg_type"] for d in dishes)),
        "jain_friendly": sum(d["jain_friendly"] for d in dishes),
        "allergens": dict(collections.Counter(a for d in dishes for a in d["allergens"])),
        "nonstandard_description_ids": unusual,
        "different_price_same_restaurant_and_name": sum(len(prices) > 1 for prices in conflicts.values()),
        "fish_fry_empty_allergens": sum("Fish Fry" in d["name"] and not d["allergens"] for d in dishes),
        "opening_hours": dict(collections.Counter(r["open_hours"] for r in restaurants)),
        "spice_house_7_exists": any(r["name"] == "Spice House 7" for r in restaurants),
        "soy_free_veg_chinese_restaurant_dishes": sum(rs[d["restaurant_id"]]["cuisine"] == "Chinese" and d["veg_type"] == "veg" and "soy" not in d["allergens"] for d in dishes),
        "expectation_counts": dict(collections.Counter(k for i in intents for k in i["expect"])),
        "cities": counts,
    }
    print(json.dumps(result, indent=2, ensure_ascii=False))
if __name__ == "__main__":
    main()
