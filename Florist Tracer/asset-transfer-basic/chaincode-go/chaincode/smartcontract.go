package chaincode

import (
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/hyperledger/fabric-contract-api-go/v2/contractapi"
)

type SmartContract struct {
	contractapi.Contract
}

type FlowerBouquet struct {
	ID              string `json:"ID"`
	FlowerType      string `json:"FlowerType"`
	FloristID       string `json:"FloristID"`
	CurrentLocation string `json:"CurrentLocation"`
	Holder          string `json:"Holder"`
	Status          string `json:"Status"`
}

type FlowerBouquetHistory struct {
	TxID      string         `json:"txId"`
	Timestamp string         `json:"timestamp"`
	IsDelete  bool           `json:"isDelete"`
	Record    *FlowerBouquet `json:"record,omitempty"`
}

var allowedStatuses = map[string]struct{}{
	"Harvested":  {},
	"Assembled":  {},
	"In-Transit": {},
	"Delivered":  {},
}

func (s *SmartContract) CreateAsset(ctx contractapi.TransactionContextInterface, id, flowerType, floristID, currentLocation, holder, status string) error {
	id = strings.TrimSpace(id)
	flowerType = strings.TrimSpace(flowerType)
	floristID = strings.TrimSpace(floristID)
	currentLocation = strings.TrimSpace(currentLocation)
	holder = strings.TrimSpace(holder)
	status = strings.TrimSpace(status)

	if id == "" || flowerType == "" || floristID == "" || currentLocation == "" || holder == "" {
		return fmt.Errorf("id, flowerType, floristID, currentLocation, and holder are required")
	}
	if err := validateStatus(status); err != nil {
		return err
	}

	exists, err := s.AssetExists(ctx, id)
	if err != nil {
		return err
	}
	if exists {
		return fmt.Errorf("the flower bouquet %s already exists", id)
	}

	bouquet := FlowerBouquet{
		ID:              id,
		FlowerType:      flowerType,
		FloristID:       floristID,
		CurrentLocation: currentLocation,
		Holder:          holder,
		Status:          status,
	}

	bouquetJSON, err := json.Marshal(bouquet)
	if err != nil {
		return err
	}

	return ctx.GetStub().PutState(id, bouquetJSON)
}

func (s *SmartContract) ReadAsset(ctx contractapi.TransactionContextInterface, id string) (*FlowerBouquet, error) {
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, fmt.Errorf("id is required")
	}

	bouquetJSON, err := ctx.GetStub().GetState(id)
	if err != nil {
		return nil, fmt.Errorf("failed to read from world state: %v", err)
	}
	if bouquetJSON == nil {
		return nil, fmt.Errorf("the flower bouquet %s does not exist", id)
	}

	var bouquet FlowerBouquet
	if err := json.Unmarshal(bouquetJSON, &bouquet); err != nil {
		return nil, err
	}

	return &bouquet, nil
}

func (s *SmartContract) TransferAsset(ctx contractapi.TransactionContextInterface, id, currentLocation, holder, status string) error {
	id = strings.TrimSpace(id)
	currentLocation = strings.TrimSpace(currentLocation)
	holder = strings.TrimSpace(holder)
	status = strings.TrimSpace(status)

	if id == "" {
		return fmt.Errorf("id is required")
	}
	if currentLocation == "" || holder == "" {
		return fmt.Errorf("currentLocation and holder are required")
	}
	if err := validateStatus(status); err != nil {
		return err
	}

	bouquet, err := s.ReadAsset(ctx, id)
	if err != nil {
		return err
	}

	bouquet.CurrentLocation = currentLocation
	bouquet.Holder = holder
	bouquet.Status = status

	bouquetJSON, err := json.Marshal(bouquet)
	if err != nil {
		return err
	}

	return ctx.GetStub().PutState(id, bouquetJSON)
}

func (s *SmartContract) GetAssetHistory(ctx contractapi.TransactionContextInterface, id string) ([]FlowerBouquetHistory, error) {
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, fmt.Errorf("id is required")
	}

	resultsIterator, err := ctx.GetStub().GetHistoryForKey(id)
	if err != nil {
		return nil, err
	}
	defer resultsIterator.Close()

	var history []FlowerBouquetHistory
	for resultsIterator.HasNext() {
		modification, err := resultsIterator.Next()
		if err != nil {
			return nil, err
		}

		entry := FlowerBouquetHistory{
			TxID:      modification.TxId,
			Timestamp: modification.Timestamp.AsTime().UTC().Format(time.RFC3339),
			IsDelete:  modification.IsDelete,
		}

		if !modification.IsDelete && len(modification.Value) > 0 {
			var bouquet FlowerBouquet
			if err := json.Unmarshal(modification.Value, &bouquet); err != nil {
				return nil, err
			}
			entry.Record = &bouquet
		}

		history = append(history, entry)
	}

	return history, nil
}

func (s *SmartContract) GetAllAssets(ctx contractapi.TransactionContextInterface) ([]*FlowerBouquet, error) {
	resultsIterator, err := ctx.GetStub().GetStateByRange("", "")
	if err != nil {
		return nil, err
	}
	defer resultsIterator.Close()

	var bouquets []*FlowerBouquet
	for resultsIterator.HasNext() {
		queryResponse, err := resultsIterator.Next()
		if err != nil {
			return nil, err
		}

		var bouquet FlowerBouquet
		if err := json.Unmarshal(queryResponse.Value, &bouquet); err != nil {
			return nil, err
		}
		bouquets = append(bouquets, &bouquet)
	}

	return bouquets, nil
}

func (s *SmartContract) AssetExists(ctx contractapi.TransactionContextInterface, id string) (bool, error) {
	bouquetJSON, err := ctx.GetStub().GetState(id)
	if err != nil {
		return false, fmt.Errorf("failed to read from world state: %v", err)
	}

	return bouquetJSON != nil, nil
}

func validateStatus(status string) error {
	if status == "" {
		return fmt.Errorf("status is required")
	}
	if _, ok := allowedStatuses[status]; !ok {
		return fmt.Errorf("invalid status %q. allowed values are Harvested, Assembled, In-Transit, Delivered", status)
	}
	return nil
}
